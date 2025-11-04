import React, { Component } from 'react';
import { View, Text, StyleSheet,TouchableOpacity, ScrollView, Picker } from 'react-native';
import Prompt from 'react-native-prompt';
import { DatePicker, List, InputItem, Button, Card } from 'antd-mobile';
import Spinner from 'react-native-loading-spinner-overlay';
import { firebaseRef } from '../services/firebase.js'
import { sha256 } from 'react-native-sha256';

export default class SchoolBus extends Component {
    constructor(props) {
        super(props);
    
        this.state = {
          page: 'first',
          visible : false,
          editInfo : false,
          attorney : {
            name : "", 
            last_name : "", 
            county : "", 
            street: "", 
            street_number : "", 
            children: [], 
            number_children: 0
          }
        };
    }
    showPop(){
      console.log(this.state)
    }
    async getLatitudeandLongitude() {
        try {
            const { street = "", street_number = "" } = this.state.attorney;
            const trimmedStreet = street.trim();
            const trimmedStreetNumber = street_number.toString().trim();

            if (!trimmedStreet || !trimmedStreetNumber) {
                return null;
            }

            const address = encodeURIComponent(`${trimmedStreetNumber} ${trimmedStreet}`);
            let response = await fetch('https://maps.googleapis.com/maps/api/geocode/json?address=' + address + '&key=AIzaSyARV6XwdjIT_xO7vsZkCiMrlSgWCc21QDM');
            let responseJson = await response.json();

            if (!responseJson.results || responseJson.results.length === 0) {
                return null;
            }

            console.log(responseJson.results[0].geometry.location)
            return responseJson.results[0].geometry.location;
        } catch (error) {
            console.error(error);
            return null;
        }
    } 
    async editToggle(){
        console.log(this.state.attorney)
        const edit = this.state.editInfo;

        if (edit) {
            this.setState({ visible: true });
            try {
                const coordinates = await this.getLatitudeandLongitude();
                const user = firebaseRef.auth().currentUser;

                if (!user || !user.email) {
                    throw new Error('No authenticated user found.');
                }

                const hash = await sha256(user.email);
                const personalInfoRef = firebaseRef.database().ref('Attorney/' + hash + '/personal_info');
                const updatePayload = {
                    name: this.state.attorney.name,
                    last_name: this.state.attorney.last_name,
                    street: this.state.attorney.street,
                    street_number: this.state.attorney.street_number,
                    county: this.state.attorney.county,
                };

                if (coordinates) {
                    updatePayload.latitude = coordinates.lat;
                    updatePayload.longitude = coordinates.lng;
                }

                await personalInfoRef.update(updatePayload);
                const currentUser = firebaseRef.auth().currentUser;
                if (currentUser) {
                    await currentUser.updateProfile({
                        displayName: hash
                    });
                }
            } catch (error) {
                console.log(error);
                const message = error && error.message ? error.message : 'No se pudo actualizar su información personal';
                alert(message);
            } finally {
                this.setState({ visible: false, editInfo: false });
            }

            return;
        }

        this.setState({ editInfo: true });
    }
    componentDidMount(){
        var user = firebaseRef.auth().currentUser;
        sha256(user.email).then( hash => {
            let search = "Attorney/"+hash+"/personal_info"
            var ref = firebaseRef.database().ref(search);
            console.log(search)
            console.log(ref)
            ref.once("value")
                .then((snapshot) => {
                    console.log(snapshot.child("children").numChildren()) 
                    let temp_atorney = this.state.attorney
                    temp_atorney = { 
                        name : snapshot.child("name").val(), 
                        last_name : snapshot.child("last_name").val(), 
                        county : snapshot.child("county").val(), 
                        street : snapshot.child("street").val(), 
                        street_number : snapshot.child("street_number").val(), 
                        children: snapshot.child("children").val() , 
                        number_children: snapshot.child("children").numChildren() 
                    }
                    this.setState({attorney : temp_atorney })
            });
              
        })
    }
    handleChange(value,key){
        console.log(value)
        console.log(key)
        if (key == "name"){
            this.setState({attorney: {...this.state.attorney, name : value } });
        }
        if (key == "last_name"){
            this.setState({attorney: {...this.state.attorney, last_name : value } });
        }
        if (key == "county"){
            this.setState({attorney: {...this.state.attorney, county : value } });
        }
        if (key == "street"){
            this.setState({attorney: {...this.state.attorney, street : value } });
        }
        if (key == "street_number"){
            this.setState({attorney: {...this.state.attorney, street_number : value } });
        }
    }
    render() {

        const { page } = this.state;
         
        // const tabbarStyles = [styles.tabbar];
        // if (Platform.OS === 'android') tabbarStyles.push(styles.androidTabbar);
        
        return (
          <View style={styles.container}>           
            <ScrollView>
                <List style={styles.list} renderHeader={() => 'Su información personal'}>
                    <InputItem
                        type = "text"                    
                        editable = {this.state.editInfo}
                        placeholder = "Nombre"
                        defaultValue ={this.state.attorney.name}
                        onChange = {(value) => this.handleChange(value,"name")}
                        key = "name"
                    >
                    Nombre:
                    </InputItem>
                    <InputItem
                        type = "text"                    
                        editable = {this.state.editInfo}
                        placeholder = "Apellido"
                        defaultValue = {this.state.attorney.last_name}
                        onChange = {(value) => this.handleChange(value,"last_name")}
                    >
                    Apellido:
                    </InputItem>

                </List>
                <List style={styles.list} renderHeader={() => 'Dirección para buscar sus hijos'}>
                  <List.Item>
                      <Text> Comuna </Text>
                      <Picker
                          style={styles.picker}
                          selectedValue={this.state.attorney.county}
                          onValueChange={(lang) => this.handleChange(lang, "county")}
                          mode = 'dialog'
                          enabled = {this.state.editInfo}>
                        <Picker.Item label="Santiago" value="ST" />
                        <Picker.Item label="Puente Alto" value="PT" />
                    </Picker>
                </List.Item>
                    <InputItem
                        type = "text"                    
                        editable = {this.state.editInfo}
                        placeholder = "Calle/pasaje"
                        defaultValue = {this.state.attorney.street}
                        onChange = {(value) => this.handleChange(value,"street")}
                    >
                    Calle/pasaje:
                    </InputItem>
                    <InputItem
                        type = "number"                    
                        editable = {this.state.editInfo}
                        placeholder = "Número"
                        defaultValue = {this.state.attorney.street_number}
                        onChange = {(value) => this.handleChange(value,"street_number")}
                    >
                    Número:
                    </InputItem>
                </List>
                
            </ScrollView>
            <View style={styles.form}>
                        <View style={styles.formContainer}>
                            <TouchableOpacity style={styles.buttonContainer} onPress={this.editToggle.bind(this)}>
                                <Text style={styles.buttonText}> 
                                    Editar mis datos
                                </Text>
                            </TouchableOpacity>
                        </View>
                </View>
              <Spinner visible={this.state.visible} textContent={"Cargando..."} textStyle={{color: '#FFF'}} />       
          </View>  
          


               //<View style={styles.container}>
        //     <NavBar leftContent="back"
        //   mode="light"
        //   onLeftClick={() => console.log('onLeftClick')}
        //   rightContent={[
        //     <Icon key="0" type="search" style={{ marginRight: '0.32rem' }} />,
        //     <Icon key="1" type="ellipsis" />,
        //   ]}
        // >NavBar</NavBar>        
        //     <Tabs
        //       selected={page}
        //       style={tabbarStyles}
        //       selectedStyle={{color:'red'}} onSelect={el=>this.setState({page:el.props.name})}
        //     >
        //         <Text name="first">
        //           First
        //         </Text>
        //         <Text name="second">Second</Text>
        //         <Text name="third">Third</Text>
        //     </Tabs>
    
        //     <Button> Start </Button>
        //     <Text>CodeSharing App</Text>
        //     <Text>{page}</Text>
        //   </View>
        )
      }
}    
// module.exports = InputScreen;  

const styles = StyleSheet.create({
  container: {
      flex: 1,
      backgroundColor: '#fafafa'
  },
  logoContainer:{
      alignItems: 'center',
      flexGrow: 1,
      justifyContent: 'center',
      flex:1
  },
  logo: {
      width: 150,
      height: 250
  },
  title: {
      color: 'black',
      textAlign: 'center',
      marginTop: 10
  },
  input: {
      height: 40,
      color: 'rgba(255,255,255,0.7)',
      marginBottom: 20,
      color: 'black',
      paddingHorizontal: 10
  },
  formContainer: {
      padding: 20
  },
  buttonContainer:{
      backgroundColor: '#f1c40f',
      paddingVertical: 20
  },
  buttonRegisterContainer:{
      backgroundColor: '#FFB74D',
      paddingVertical: 5,
      marginTop: 10
  },
  buttonText: {
      textAlign: 'center',
      color: 'black',
      fontWeight: '700'
  },
  picker: {
    width: '100%',
  },
});
